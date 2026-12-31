package com.clinevo.smart_inbox_backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class HospitalRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public String type;
    @Column(length = 8000)
    public String data;
    public LocalDateTime createdAt;
}
