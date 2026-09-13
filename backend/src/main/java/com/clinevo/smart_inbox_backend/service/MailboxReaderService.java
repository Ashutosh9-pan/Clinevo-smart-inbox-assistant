package com.clinevo.smart_inbox_backend.service;

import com.clinevo.smart_inbox_backend.entity.InboxItem;
import com.clinevo.smart_inbox_backend.repository.InboxItemRepository;

import jakarta.mail.Address;
import jakarta.mail.BodyPart;
import jakarta.mail.Flags;
import jakarta.mail.Folder;
import jakarta.mail.Message;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.Session;
import jakarta.mail.Store;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.search.FlagTerm;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Properties;

@Service
public class MailboxReaderService {

    private final InboxItemRepository repository;
    private final InboxProcessingService inboxProcessingService;
    private final PdfProcessingQueueService processingQueue;

    @Value("${mail.imap.host}")
    private String host;

    @Value("${mail.imap.port:993}")
    private int port;

    @Value("${mail.imap.username}")
    private String username;

    @Value("${mail.imap.password}")
    private String password;

    @Value("${mail.imap.folder:INBOX}")
    private String folderName;

    public MailboxReaderService(
            InboxItemRepository repository,
            InboxProcessingService inboxProcessingService,
            PdfProcessingQueueService processingQueue
    ) {
        this.repository = repository;
        this.inboxProcessingService = inboxProcessingService;
        this.processingQueue = processingQueue;
    }

    @Scheduled(
            fixedDelayString = "${mail.imap.poll-interval:30000}"
    )
    public void pollMailbox() {

        Store store = null;
        Folder inbox = null;

        try {

            if (username == null ||
                    username.isBlank() ||
                    password == null ||
                    password.isBlank()) {

                System.out.println(
                        "[MAILBOX] Mailbox credentials are not configured."
                );

                return;
            }

            Properties props = new Properties();

            props.put(
                    "mail.store.protocol",
                    "imaps"
            );

            props.put(
                    "mail.imaps.host",
                    host
            );

            props.put(
                    "mail.imaps.port",
                    String.valueOf(port)
            );

            props.put(
                    "mail.imaps.ssl.enable",
                    "true"
            );

            // Gmail certificate trust
            props.put(
                    "mail.imaps.ssl.trust",
                    host
            );

            props.put(
                    "mail.imaps.ssl.checkserveridentity",
                    "true"
            );

            props.put(
                    "mail.imaps.ssl.protocols",
                    "TLSv1.2 TLSv1.3"
            );

            props.put(
                    "mail.imaps.connectiontimeout",
                    "10000"
            );

            props.put(
                    "mail.imaps.timeout",
                    "15000"
            );

            props.put(
                    "mail.imaps.writetimeout",
                    "15000"
            );

            Session session =
                    Session.getInstance(props);

            store =
                    session.getStore("imaps");

            System.out.println(
                    "[MAILBOX] Connecting to "
                            + host
                            + ":"
                            + port
            );

            store.connect(
                    host,
                    port,
                    username,
                    password
            );

            System.out.println(
                    "[MAILBOX] Connected successfully."
            );

            inbox =
                    store.getFolder(folderName);

            if (!inbox.exists()) {

                System.out.println(
                        "[MAILBOX] Folder does not exist: "
                                + folderName
                );

                return;
            }

            inbox.open(
                    Folder.READ_WRITE
            );

            Message[] messages =
                    inbox.search(
                            new FlagTerm(
                                    new Flags(
                                            Flags.Flag.SEEN
                                    ),
                                    false
                            )
                    );

            System.out.println(
                    "[MAILBOX] Unread messages found: "
                            + messages.length
            );

            for (Message message : messages) {

                try {

                    processMessage(message);

                    // Mark as seen only after successful processing
                    message.setFlag(
                            Flags.Flag.SEEN,
                            true
                    );

                    System.out.println(
                            "[MAILBOX] Message marked as processed."
                    );

                } catch (Exception e) {

                    System.err.println(
                            "[MAILBOX] Failed to process message: "
                                    + e.getMessage()
                    );

                    e.printStackTrace();
                }
            }

        } catch (Exception e) {

            System.err.println(
                    "[MAILBOX] Mailbox polling failed: "
                            + e.getClass().getSimpleName()
                            + " - "
                            + e.getMessage()
            );

            e.printStackTrace();

        } finally {

            try {

                if (inbox != null &&
                        inbox.isOpen()) {

                    inbox.close(false);
                }

            } catch (Exception ignored) {
            }

            try {

                if (store != null &&
                        store.isConnected()) {

                    store.close();
                }

            } catch (Exception ignored) {
            }
        }
    }

    /**
     * Read email metadata and process PDF attachments.
     */
    private void processMessage(
            Message message
    ) throws Exception {

        String sender =
                extractSender(message);

        String subject =
                message.getSubject();

        if (subject == null ||
                subject.isBlank()) {

            subject = "(No subject)";
        }

        Date receivedDate =
                message.getReceivedDate();

        String body =
                extractText(message);

        System.out.println(
                "\n================================================="
        );

        System.out.println(
                "[MAILBOX] New email"
        );

        System.out.println(
                "[MAILBOX] From: "
                        + sender
        );

        System.out.println(
                "[MAILBOX] Subject: "
                        + subject
        );

        System.out.println(
                "[MAILBOX] Date: "
                        + receivedDate
        );

        System.out.println(
                "[MAILBOX] Body:"
        );

        System.out.println(
                body
        );

        List<AttachmentData> pdfAttachments =
                new ArrayList<>();

        collectPdfAttachments(
                message,
                pdfAttachments
        );

        System.out.println(
                "[MAILBOX] PDF attachments found: "
                        + pdfAttachments.size()
        );

        /*
         * Process every PDF attachment as a separate inbox item.
         */
        for (AttachmentData attachment : pdfAttachments) {

            System.out.println(
                    "[MAILBOX] Processing PDF: "
                            + attachment.fileName
            );

            InboxItem savedItem =
                    processingQueue.submitAndWait(
                            attachment.bytes,
                            attachment.fileName,
                            sender,
                            subject,
                            body,
                            receivedDate
                    );

            System.out.println(
                    "[MAILBOX] PDF processed successfully. "
                            + "Inbox ID: "
                            + savedItem.getId()
            );
        }

        /*
         * If an email contains no PDF, keep a normal email record
         * so the mailbox is still visible in the queue.
         */
        if (pdfAttachments.isEmpty()) {

            InboxItem item =
                    InboxItem.builder()
                            .sender(sender)
                            .subject(subject)
                            .body(body)
                            .emailDate(
                                    receivedDate != null
                                            ? receivedDate
                                            .toInstant()
                                            .atZone(
                                                    ZoneId.systemDefault()
                                            )
                                            .toLocalDateTime()
                                            : null
                            )
                            .classification(
                                    "NOT_RELEVANT"
                            )
                            .classificationConfidence(
                                    0.0
                            )
                            .classificationReason(
                                    "Email received from test mailbox "
                                            + "without a PDF attachment."
                            )
                            .reviewerDecision(
                                    "PENDING"
                            )
                            .build();

            repository.save(item);

            System.out.println(
                    "[MAILBOX] Non-PDF email saved."
            );
        }

        System.out.println(
                "=================================================\n"
        );
    }

    /**
     * Recursively find PDF attachments.
     */
    private void collectPdfAttachments(
            Part part,
            List<AttachmentData> pdfAttachments
    ) throws Exception {

        if (part.isMimeType("multipart/*")) {

            Multipart multipart =
                    (Multipart) part.getContent();

            for (int i = 0;
                 i < multipart.getCount();
                 i++) {

                BodyPart bodyPart =
                        multipart.getBodyPart(i);

                collectPdfAttachments(
                        bodyPart,
                        pdfAttachments
                );
            }

            return;
        }

        String fileName =
                part.getFileName();

        String contentType =
                part.getContentType();

        boolean pdfByName =
                fileName != null &&
                        fileName
                                .toLowerCase()
                                .endsWith(".pdf");

        boolean pdfByType =
                contentType != null &&
                        contentType
                                .toLowerCase()
                                .startsWith(
                                        "application/pdf"
                                );

        String disposition =
                part.getDisposition();

        boolean attachment =
                Part.ATTACHMENT.equalsIgnoreCase(
                        disposition
                );

        if ((pdfByName || pdfByType) &&
                (attachment || fileName != null)) {

            byte[] bytes =
                    readBytes(
                            part.getInputStream()
                    );

            if (bytes.length > 0) {

                if (fileName == null ||
                        fileName.isBlank()) {

                    fileName = "email-attachment.pdf";
                }

                pdfAttachments.add(
                        new AttachmentData(
                                fileName,
                                bytes
                        )
                );

                System.out.println(
                        "[MAILBOX] PDF attachment detected: "
                                + fileName
                );
            }
        }
    }

    private String extractSender(
            Message message
    ) throws Exception {

        Address[] addresses =
                message.getFrom();

        if (addresses == null ||
                addresses.length == 0) {

            return "Unknown sender";
        }

        Address address =
                addresses[0];

        if (address instanceof InternetAddress internetAddress) {

            String personal =
                    internetAddress.getPersonal();

            if (personal != null &&
                    !personal.isBlank()) {

                return personal
                        + " <"
                        + internetAddress.getAddress()
                        + ">";
            }

            return internetAddress.getAddress();
        }

        return address.toString();
    }

    private String extractText(
            Message message
    ) throws Exception {

        Object content =
                message.getContent();

        if (content instanceof String text) {

            return text.trim();
        }

        if (content instanceof Multipart multipart) {

            StringBuilder text =
                    new StringBuilder();

            extractTextFromMultipart(
                    multipart,
                    text
            );

            return text
                    .toString()
                    .trim();
        }

        return "";
    }

    private void extractTextFromMultipart(
            Multipart multipart,
            StringBuilder text
    ) throws Exception {

        for (int i = 0;
             i < multipart.getCount();
             i++) {

            BodyPart part =
                    multipart.getBodyPart(i);

            String fileName =
                    part.getFileName();

            String disposition =
                    part.getDisposition();

            /*
             * Skip actual file attachments.
             */
            if (fileName != null ||
                    Part.ATTACHMENT.equalsIgnoreCase(
                            disposition
                    )) {

                continue;
            }

            Object content =
                    part.getContent();

            if (content instanceof String partText) {

                text.append(
                        partText
                ).append("\n");

            } else if (
                    content instanceof Multipart nestedMultipart
            ) {

                extractTextFromMultipart(
                        nestedMultipart,
                        text
                );
            }
        }
    }

    private byte[] readBytes(
            java.io.InputStream inputStream
    ) throws Exception {

        java.io.ByteArrayOutputStream output =
                new java.io.ByteArrayOutputStream();

        byte[] buffer =
                new byte[8192];

        int bytesRead;

        while (
                (bytesRead =
                        inputStream.read(buffer)) != -1
        ) {

            output.write(
                    buffer,
                    0,
                    bytesRead
            );
        }

        return output.toByteArray();
    }

    /**
     * Simple internal attachment holder.
     */
    private static class AttachmentData {

        private final String fileName;
        private final byte[] bytes;

        private AttachmentData(
                String fileName,
                byte[] bytes
        ) {
            this.fileName = fileName;
            this.bytes = bytes;
        }
    }
}