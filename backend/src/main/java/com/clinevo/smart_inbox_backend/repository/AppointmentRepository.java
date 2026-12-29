package com.clinevo.smart_inbox_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinevo.smart_inbox_backend.entity.Appointment;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
}
