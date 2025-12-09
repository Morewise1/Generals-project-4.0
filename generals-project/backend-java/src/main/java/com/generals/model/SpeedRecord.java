package com.generals.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "speed_record")
public class SpeedRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "player_name", nullable = false, length = 50, unique = true)
    private String playerName;

    @Column(name = "win_time_seconds", nullable = false)
    private Integer winTimeSeconds;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // 构造函数
    public SpeedRecord() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    public SpeedRecord(String playerName, Integer winTimeSeconds) {
        this();
        this.playerName = playerName;
        this.winTimeSeconds = winTimeSeconds;
    }

    // Getter和Setter方法
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getPlayerName() {
        return playerName;
    }

    public void setPlayerName(String playerName) {
        this.playerName = playerName;
    }

    public Integer getWinTimeSeconds() {
        return winTimeSeconds;
    }

    public void setWinTimeSeconds(Integer winTimeSeconds) {
        this.winTimeSeconds = winTimeSeconds;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}