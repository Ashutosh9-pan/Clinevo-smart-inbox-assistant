package com.clinevo.smart_inbox_backend.repository;

import com.clinevo.smart_inbox_backend.entity.InboxItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InboxItemRepository extends JpaRepository<InboxItem, Long> {
}