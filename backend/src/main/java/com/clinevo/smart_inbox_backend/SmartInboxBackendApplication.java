package com.clinevo.smart_inbox_backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@SpringBootApplication
public class SmartInboxBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(SmartInboxBackendApplication.class, args);
	}

}
