package com.generals.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "game_record")
public class GameRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "player_name", nullable = false, length = 50)
    private String playerName;

    @Column(name = "game_result", nullable = false, length = 20)
    private String gameResult; // WIN 或 LOSE

    @Column(name = "win_time_seconds")
    private Integer winTimeSeconds;

    @Column(name = "player_territory", nullable = false)
    private Integer playerTerritory;

    @Column(name = "player_army", nullable = false)
    private Integer playerArmy;

    @Column(name = "game_date")
    private LocalDateTime gameDate;

    // 构造函数
    public GameRecord() {
        this.gameDate = LocalDateTime.now();
    }

    public GameRecord(String playerName, String gameResult, Integer winTimeSeconds,
                      Integer playerTerritory, Integer playerArmy) {
        this();
        this.playerName = playerName;
        this.gameResult = gameResult;
        this.winTimeSeconds = winTimeSeconds;
        this.playerTerritory = playerTerritory;
        this.playerArmy = playerArmy;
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

    public String getGameResult() {
        return gameResult;
    }

    public void setGameResult(String gameResult) {
        this.gameResult = gameResult;
    }

    public Integer getWinTimeSeconds() {
        return winTimeSeconds;
    }

    public void setWinTimeSeconds(Integer winTimeSeconds) {
        this.winTimeSeconds = winTimeSeconds;
    }

    public Integer getPlayerTerritory() {
        return playerTerritory;
    }

    public void setPlayerTerritory(Integer playerTerritory) {
        this.playerTerritory = playerTerritory;
    }

    public Integer getPlayerArmy() {
        return playerArmy;
    }

    public void setPlayerArmy(Integer playerArmy) {
        this.playerArmy = playerArmy;
    }

    public LocalDateTime getGameDate() {
        return gameDate;
    }

    public void setGameDate(LocalDateTime gameDate) {
        this.gameDate = gameDate;
    }
}