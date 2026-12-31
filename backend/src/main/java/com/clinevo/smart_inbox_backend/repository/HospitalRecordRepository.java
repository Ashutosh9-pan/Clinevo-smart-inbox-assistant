package com.clinevo.smart_inbox_backend.repository;

import com.clinevo.smart_inbox_backend.entity.HospitalRecord;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HospitalRecordRepository extends JpaRepository<HospitalRecord, Long> {
    List<HospitalRecord> findByTypeOrderByIdDesc(String type);
}
