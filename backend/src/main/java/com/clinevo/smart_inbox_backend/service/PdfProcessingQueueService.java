package com.clinevo.smart_inbox_backend.service;

import com.clinevo.smart_inbox_backend.entity.InboxItem;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Service;

import java.util.concurrent.BlockingQueue;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Simple in-process FIFO queue for PDF/OCR/AI processing.
 *
 * Requests are accepted by the controller, copied into a queue-safe job,
 * and processed by a dedicated worker thread. The public API can still
 * wait for the completed InboxItem, so the existing Angular contract
 * does not need to change.
 */
@Service
public class PdfProcessingQueueService {

    private final InboxProcessingService inboxProcessingService;

    private final BlockingQueue<PdfProcessingJob> queue =
            new LinkedBlockingQueue<>();

    private final AtomicBoolean running =
            new AtomicBoolean(false);

    private final AtomicBoolean workerBusy =
            new AtomicBoolean(false);

    private final AtomicInteger queuedCount =
            new AtomicInteger(0);

    private final AtomicLong completedCount =
            new AtomicLong(0);

    private final AtomicLong failedCount =
            new AtomicLong(0);

    private Thread workerThread;

    public PdfProcessingQueueService(
            InboxProcessingService inboxProcessingService
    ) {
        this.inboxProcessingService = inboxProcessingService;
    }

    @PostConstruct
    public void startWorker() {
        if (!running.compareAndSet(false, true)) {
            return;
        }

        workerThread = new Thread(
                this::workerLoop,
                "pdf-processing-worker"
        );

        workerThread.setDaemon(true);
        workerThread.start();

        System.out.println(
                "[QUEUE] PDF processing worker started."
        );
    }

    /**
     * Queue a PDF and wait for its result.
     *
     * Waiting here preserves the existing API response contract while the
     * actual PDF/OCR/AI work runs only inside the queue worker.
     */
    public InboxItem submitAndWait(
            byte[] pdfBytes,
            String fileName,
            String sender,
            String subject,
            String emailBody,
            java.util.Date receivedDate
    ) throws Exception {

        if (pdfBytes == null || pdfBytes.length == 0) {
            throw new IllegalArgumentException(
                    "PDF attachment is empty."
            );
        }

        if (!running.get()) {
            throw new IllegalStateException(
                    "PDF processing queue is not running."
            );
        }

        PdfProcessingJob job =
                new PdfProcessingJob(
                        pdfBytes.clone(),
                        fileName,
                        sender,
                        subject,
                        emailBody,
                        receivedDate
                );

        queuedCount.incrementAndGet();

        System.out.println(
                "[QUEUE] Job queued: "
                        + safeFileName(fileName)
                        + " | queueDepth="
                        + queue.size()
        );

        queue.put(job);

        try {
            return job.future.get(
                    10,
                    TimeUnit.MINUTES
            );
        } catch (java.util.concurrent.TimeoutException e) {
            throw new RuntimeException(
                    "Timed out waiting for PDF processing to complete.",
                    e
            );
        } catch (java.util.concurrent.ExecutionException e) {
            Throwable cause = e.getCause();

            if (cause instanceof Exception exception) {
                throw exception;
            }

            throw new RuntimeException(
                    "PDF processing failed.",
                    cause
            );
        }
    }

    public int getQueueDepth() {
        return queue.size();
    }

    public boolean isWorkerBusy() {
        return workerBusy.get();
    }

    public int getQueuedCount() {
        return queuedCount.get();
    }

    public long getCompletedCount() {
        return completedCount.get();
    }

    public long getFailedCount() {
        return failedCount.get();
    }

    private void workerLoop() {
        while (running.get() || !queue.isEmpty()) {

            try {
                PdfProcessingJob job =
                        queue.poll(
                                1,
                                TimeUnit.SECONDS
                        );

                if (job == null) {
                    continue;
                }

                queuedCount.updateAndGet(
                        current ->
                                Math.max(
                                        0,
                                        current - 1
                                )
                );

                workerBusy.set(true);

                System.out.println(
                        "[QUEUE] Processing: "
                                + safeFileName(job.fileName)
                                + " | queueDepth="
                                + queue.size()
                );

                try {
                    InboxItem result =
                            inboxProcessingService
                                    .processPdfAttachment(
                                            job.pdfBytes,
                                            job.fileName,
                                            job.sender,
                                            job.subject,
                                            job.emailBody,
                                            job.receivedDate
                                    );

                    completedCount.incrementAndGet();

                    job.future.complete(result);

                    System.out.println(
                            "[QUEUE] Completed: "
                                    + safeFileName(job.fileName)
                    );

                } catch (Throwable error) {

                    failedCount.incrementAndGet();

                    job.future.completeExceptionally(
                            error
                    );

                    System.err.println(
                            "[QUEUE] Failed: "
                                    + safeFileName(job.fileName)
                                    + " | "
                                    + error.getMessage()
                    );

                } finally {
                    workerBusy.set(false);
                }

            } catch (InterruptedException e) {

                if (!running.get() && queue.isEmpty()) {
                    Thread.currentThread().interrupt();
                    break;
                }

                Thread.currentThread().interrupt();

                if (running.get()) {
                    System.err.println(
                            "[QUEUE] Worker interrupted unexpectedly."
                    );
                }

                break;
            }
        }

        System.out.println(
                "[QUEUE] PDF processing worker stopped."
        );
    }

    @PreDestroy
    public void stopWorker() {

        running.set(false);

        if (workerThread != null) {
            workerThread.interrupt();
        }

        PdfProcessingJob job;

        while ((job = queue.poll()) != null) {
            queuedCount.updateAndGet(
                    current ->
                            Math.max(
                                    0,
                                    current - 1
                            )
            );

            job.future.completeExceptionally(
                    new IllegalStateException(
                            "PDF processing service is shutting down."
                    )
            );
        }

        System.out.println(
                "[QUEUE] Shutdown requested."
        );
    }

    private String safeFileName(String fileName) {
        return fileName == null || fileName.isBlank()
                ? "unnamed-document.pdf"
                : fileName;
    }

    private static final class PdfProcessingJob {

        private final byte[] pdfBytes;
        private final String fileName;
        private final String sender;
        private final String subject;
        private final String emailBody;
        private final java.util.Date receivedDate;

        private final CompletableFuture<InboxItem> future =
                new CompletableFuture<>();

        private PdfProcessingJob(
                byte[] pdfBytes,
                String fileName,
                String sender,
                String subject,
                String emailBody,
                java.util.Date receivedDate
        ) {
            this.pdfBytes = pdfBytes;
            this.fileName = fileName;
            this.sender = sender;
            this.subject = subject;
            this.emailBody = emailBody;
            this.receivedDate = receivedDate;
        }
    }
}
