package com.clinevo.smart_inbox_backend;

import java.util.ArrayList;
import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain security(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.DELETE, "/api/**").hasRole("ADMIN")
                        .anyRequest().authenticated())
                .csrf(csrf -> csrf.spa())
                .formLogin(form -> form
                        .loginPage("/login.html")
                        .loginProcessingUrl("/login")
                        .permitAll())
                .logout(out -> out.logoutSuccessUrl("/login.html?logout").permitAll());
        return http.build();
    }

    // A user exists only if its password variable is set in the environment.
    @Bean
    UserDetailsService users(Environment env) {
        List<UserDetails> users = new ArrayList<>();
        for (String name : List.of("admin", "doctor", "reception")) {
            String password = env.getProperty(name.toUpperCase() + "_PASSWORD");
            if (password != null && !password.isBlank()) {
                users.add(User.withUsername(name)
                        .password("{noop}" + password)
                        .roles(name.toUpperCase())
                        .build());
            }
        }
        return new InMemoryUserDetailsManager(users);
    }
}
