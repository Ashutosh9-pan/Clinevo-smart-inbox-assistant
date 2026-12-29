package com.clinevo.smart_inbox_backend.entity;

import java.time.LocalDate;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "appointment",
        uniqueConstraints = @UniqueConstraint(columnNames = {"doctor", "visit_date", "slot"}))
public class Appointment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public String patient;
    public String doctor;
    @jakarta.persistence.Column(name = "visit_date")
    public LocalDate visitDate;
    public String slot;
}
