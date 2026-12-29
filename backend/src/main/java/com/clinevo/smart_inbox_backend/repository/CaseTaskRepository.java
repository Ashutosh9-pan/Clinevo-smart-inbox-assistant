package com.clinevo.smart_inbox_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinevo.smart_inbox_backend.entity.CaseTask;

public interface CaseTaskRepository extends JpaRepository<CaseTask, Long> {
}
