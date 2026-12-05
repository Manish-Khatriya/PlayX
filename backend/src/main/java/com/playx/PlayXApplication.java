package com.playx;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.TimeZone;

@SpringBootApplication
public class PlayXApplication {
    public static void main(String[] args) {
        // Ensure LocalDateTime matches Indian Standard Time on cloud hosts (Render/Docker)
        TimeZone.setDefault(TimeZone.getTimeZone("Asia/Kolkata"));
        SpringApplication.run(PlayXApplication.class, args);
    }
}
