package com.clinevo.smart_inbox_backend.controller;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.clinevo.smart_inbox_backend.entity.Appointment;
import com.clinevo.smart_inbox_backend.repository.AppointmentRepository;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private static final Set<String> DOCTORS = Set.of("Dr. Mehra", "Dr. Sharma", "Dr. Khan", "Dr. Verma");
    private static final Set<String> SLOTS = Set.of(
            "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "14:00", "14:30", "15:00", "15:30", "16:00");

    private final AppointmentRepository appointments;

    public AppointmentController(AppointmentRepository appointments) {
        this.appointments = appointments;
    }

    @GetMapping
    public List<Appointment> all() {
        return appointments.findAll();
    }

    @PostMapping
    public Appointment book(@RequestBody Appointment request) {
        if (request.patient == null || request.patient.isBlank() || request.visitDate == null
                || request.doctor == null || !DOCTORS.contains(request.doctor)
                || request.slot == null || !SLOTS.contains(request.slot)
                || request.visitDate.isBefore(LocalDate.now(ZoneId.of("Asia/Kolkata")))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Check the appointment details");
        }
        request.id = null;
        try {
            return appointments.saveAndFlush(request);
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Slot already booked");
        }
    }

    @DeleteMapping("/{id}")
    public void cancel(@PathVariable Long id) {
        appointments.deleteById(id);
    }
}
