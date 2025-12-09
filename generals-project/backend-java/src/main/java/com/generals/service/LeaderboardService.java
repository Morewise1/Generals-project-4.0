package com.generals.service;

import com.generals.model.GameRecord;
import com.generals.model.SpeedRecord;
import com.generals.model.TotalWinsRecord;
import com.generals.repository.GameRecordRepository;
import com.generals.repository.SpeedRecordRepository;
import com.generals.repository.TotalWinsRecordRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class LeaderboardService {

    @Autowired
    private SpeedRecordRepository speedRecordRepository;

    @Autowired
    private TotalWinsRecordRepository totalWinsRecordRepository;

    @Autowired
    private GameRecordRepository gameRecordRepository;

    private final Map<String, LocalDateTime> gameStartTimes = new HashMap<>();

    // 记录游戏开始时间
    public void recordGameStart(String playerName) {
        gameStartTimes.put(playerName, LocalDateTime.now());
    }

    // 记录游戏胜利
    @Transactional
    public Map<String, Object> recordGameWin(String playerName, Integer finalTerritory, Integer finalArmy) {
        Map<String, Object> result = new HashMap<>();

        // 计算游戏时间
        LocalDateTime startTime = gameStartTimes.get(playerName);
        if (startTime == null) {
            startTime = LocalDateTime.now().minusMinutes(1); // 默认1分钟
        }

        Duration duration = Duration.between(startTime, LocalDateTime.now());
        long winTimeSeconds = duration.getSeconds();

        // 保存游戏记录
        GameRecord gameRecord = new GameRecord(playerName, "WIN", (int) winTimeSeconds,
                finalTerritory, finalArmy);
        gameRecordRepository.save(gameRecord);

        // 更新速攻榜
        Optional<SpeedRecord> existingSpeedRecord = speedRecordRepository.findByPlayerName(playerName);
        SpeedRecord speedRecord;

        if (existingSpeedRecord.isPresent()) {
            speedRecord = existingSpeedRecord.get();
            // 如果这次时间更短，则更新
            if (winTimeSeconds < speedRecord.getWinTimeSeconds()) {
                speedRecord.setWinTimeSeconds((int) winTimeSeconds);
                speedRecordRepository.save(speedRecord);
                result.put("speedRecordUpdated", true);
                result.put("newBestTime", winTimeSeconds);
            } else {
                result.put("speedRecordUpdated", false);
            }
        } else {
            // 首次记录
            speedRecord = new SpeedRecord(playerName, (int) winTimeSeconds);
            speedRecordRepository.save(speedRecord);
            result.put("speedRecordUpdated", true);
            result.put("newBestTime", winTimeSeconds);
        }

        // 更新总胜场榜
        Optional<TotalWinsRecord> existingWinsRecord = totalWinsRecordRepository.findByPlayerName(playerName);
        TotalWinsRecord totalWinsRecord;

        if (existingWinsRecord.isPresent()) {
            totalWinsRecord = existingWinsRecord.get();
            totalWinsRecord.incrementWins();
        } else {
            totalWinsRecord = new TotalWinsRecord(playerName);
            totalWinsRecord.incrementWins();
        }

        totalWinsRecordRepository.save(totalWinsRecord);

        // 返回结果
        result.put("winTimeSeconds", winTimeSeconds);
        result.put("playerName", playerName);
        result.put("totalWins", totalWinsRecord.getTotalWins());
        result.put("bestTime", speedRecord.getWinTimeSeconds());
        result.put("message", "游戏记录保存成功");

        return result;
    }

    // 记录游戏失败
    @Transactional
    public void recordGameLose(String playerName, Integer finalTerritory, Integer finalArmy) {
        GameRecord gameRecord = new GameRecord(playerName, "LOSE", null,
                finalTerritory, finalArmy);
        gameRecordRepository.save(gameRecord);
    }

    // 获取速攻榜
    public List<SpeedRecord> getSpeedLeaderboard() {
        return speedRecordRepository.findTop10OrderByWinTimeAsc();
    }

    // 获取总胜场榜
    public List<TotalWinsRecord> getTotalWinsLeaderboard() {
        return totalWinsRecordRepository.findTop10OrderByTotalWinsDesc();
    }

    // 获取玩家的个人记录
    public Map<String, Object> getPlayerStats(String playerName) {
        Map<String, Object> stats = new HashMap<>();

        // 获取速攻记录
        Optional<SpeedRecord> speedRecord = speedRecordRepository.findByPlayerName(playerName);
        speedRecord.ifPresent(record -> {
            stats.put("bestTime", record.getWinTimeSeconds());
            stats.put("bestTimeUpdated", record.getUpdatedAt());
        });

        // 获取总胜场记录
        Optional<TotalWinsRecord> totalWinsRecord = totalWinsRecordRepository.findByPlayerName(playerName);
        totalWinsRecord.ifPresent(record -> {
            stats.put("totalWins", record.getTotalWins());
            stats.put("lastWinTime", record.getLastWinTime());
        });

        // 获取游戏总记录
        Long totalGames = gameRecordRepository.countWinsByPlayerName(playerName);
        stats.put("totalGames", totalGames);

        // 获取最近10场游戏记录
        List<GameRecord> recentGames = gameRecordRepository.findByPlayerNameOrderByGameDateDesc(playerName);
        if (recentGames.size() > 10) {
            recentGames = recentGames.subList(0, 10);
        }
        stats.put("recentGames", recentGames);

        return stats;
    }

    // 清除游戏开始时间记录
    public void clearGameStartTime(String playerName) {
        gameStartTimes.remove(playerName);
    }
}