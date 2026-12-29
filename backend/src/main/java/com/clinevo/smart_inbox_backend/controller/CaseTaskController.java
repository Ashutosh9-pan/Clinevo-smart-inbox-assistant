package com.clinevo.smart_inbox_backend.controller;

import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.clinevo.smart_inbox_backend.entity.CaseTask;
import com.clinevo.smart_inbox_backend.repository.CaseTaskRepository;

@RestController
@RequestMapping("/api/tasks")
public class CaseTaskController {

    private static final Set<String> STATUSES = Set.of("PENDING", "IN_PROGRESS", "DONE");
    private final CaseTaskRepository tasks;

    public CaseTaskController(CaseTaskRepository tasks) {
        this.tasks = tasks;
    }

    @GetMapping
    public List<CaseTask> all() {
        return tasks.findAll();
    }

    @PostMapping
    public CaseTask create(@RequestBody CaseTask task) {
        if (task.title == null || task.title.isBlank() || task.assignee == null || task.dueDate == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title, assignee and date are required");
        }
        task.id = null;
        task.status = "PENDING";
        return tasks.save(task);
    }

    @PutMapping("/{id}")
    public CaseTask setStatus(@PathVariable Long id, @RequestBody CaseTask change) {
        if (change.status == null || !STATUSES.contains(change.status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown status");
        }
        CaseTask task = tasks.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        task.status = change.status;
        return tasks.save(task);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        tasks.deleteById(id);
    }
}
