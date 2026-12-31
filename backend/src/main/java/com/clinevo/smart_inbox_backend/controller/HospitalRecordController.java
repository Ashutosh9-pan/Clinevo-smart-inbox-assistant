package com.clinevo.smart_inbox_backend.controller;

import com.clinevo.smart_inbox_backend.entity.HospitalRecord;
import com.clinevo.smart_inbox_backend.repository.HospitalRecordRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/records")
public class HospitalRecordController {
    private static final Set<String> TYPES =
            Set.of("patient", "queue", "prescription", "lab", "bed", "pharmacy", "bill", "vitals", "dose", "sale");

    private final HospitalRecordRepository records;

    public HospitalRecordController(HospitalRecordRepository records) {
        this.records = records;
    }

    @GetMapping("/{type}")
    public List<HospitalRecord> all(@PathVariable("type") String type) {
        return records.findByTypeOrderByIdDesc(type);
    }

    @PostMapping("/{type}")
    public HospitalRecord add(@PathVariable("type") String type, @RequestBody HospitalRecord request) {
        check(type, request);
        request.id = null;
        request.type = type;
        request.createdAt = LocalDateTime.now();
        return records.save(request);
    }

    @PutMapping("/{type}/{id}")
    public HospitalRecord change(@PathVariable("type") String type, @PathVariable("id") Long id,
                                 @RequestBody HospitalRecord request) {
        check(type, request);
        HospitalRecord saved = records.findById(id).filter(r -> r.type.equals(type))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        saved.data = request.data;
        return records.save(saved);
    }

    private void check(String type, HospitalRecord request) {
        if (!TYPES.contains(type) || request.data == null || request.data.length() > 8000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Check the record");
        }
    }
}
