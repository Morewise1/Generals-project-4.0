package com.generals.controller;

import com.generals.model.SpeedRecord;
import com.generals.model.TotalWinsRecord;
import com.generals.service.LeaderboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/leaderboard")
@CrossOrigin(origins = "*")
public class LeaderboardController {

    @Autowired
    private LeaderboardService leaderboardService;

    // 记录游戏开始
    @PostMapping("/game-start")
    public ResponseEntity<Map<String, Object>> recordGameStart(@RequestBody GameStartRequest request) {
        leaderboardService.recordGameStart(request.getPlayerName());

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "游戏开始时间已记录");
        response.put("playerName", request.getPlayerName());

        return ResponseEntity.ok(response);
    }

    // 记录游戏胜利
    @PostMapping("/game-win")
    public ResponseEntity<Map<String, Object>> recordGameWin(@RequestBody GameResultRequest request) {
        Map<String, Object> result = leaderboardService.recordGameWin(
                request.getPlayerName(),
                request.getFinalTerritory(),
                request.getFinalArmy()
        );

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", result);

        return ResponseEntity.ok(response);
    }

    // 记录游戏失败
    @PostMapping("/game-lose")
    public ResponseEntity<Map<String, Object>> recordGameLose(@RequestBody GameResultRequest request) {
        leaderboardService.recordGameLose(
                request.getPlayerName(),
                request.getFinalTerritory(),
                request.getFinalArmy()
        );

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "游戏失败记录已保存");

        return ResponseEntity.ok(response);
    }

    // 获取速攻榜
    @GetMapping("/speed")
    public ResponseEntity<Map<String, Object>> getSpeedLeaderboard() {
        List<SpeedRecord> speedRecords = leaderboardService.getSpeedLeaderboard();

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("leaderboardType", "速攻榜（最短胜利时间）");
        response.put("data", speedRecords);
        response.put("count", speedRecords.size());

        return ResponseEntity.ok(response);
    }

    // 获取总胜场榜
    @GetMapping("/total-wins")
    public ResponseEntity<Map<String, Object>> getTotalWinsLeaderboard() {
        List<TotalWinsRecord> totalWinsRecords = leaderboardService.getTotalWinsLeaderboard();

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("leaderboardType", "总胜场榜");
        response.put("data", totalWinsRecords);
        response.put("count", totalWinsRecords.size());

        return ResponseEntity.ok(response);
    }

    // 获取玩家个人数据
    @GetMapping("/player-stats/{playerName}")
    public ResponseEntity<Map<String, Object>> getPlayerStats(@PathVariable String playerName) {
        Map<String, Object> playerStats = leaderboardService.getPlayerStats(playerName);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("playerName", playerName);
        response.put("data", playerStats);

        return ResponseEntity.ok(response);
    }

    // 获取完整排行榜（包含两种榜单）
    @GetMapping("/all")
    public ResponseEntity<Map<String, Object>> getAllLeaderboards() {
        List<SpeedRecord> speedRecords = leaderboardService.getSpeedLeaderboard();
        List<TotalWinsRecord> totalWinsRecords = leaderboardService.getTotalWinsLeaderboard();

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("speedLeaderboard", speedRecords);
        response.put("totalWinsLeaderboard", totalWinsRecords);

        return ResponseEntity.ok(response);
    }

    // 请求体类
    public static class GameStartRequest {
        private String playerName;

        public String getPlayerName() {
            return playerName;
        }

        public void setPlayerName(String playerName) {
            this.playerName = playerName;
        }
    }

    public static class GameResultRequest {
        private String playerName;
        private Integer finalTerritory;
        private Integer finalArmy;

        public String getPlayerName() {
            return playerName;
        }

        public void setPlayerName(String playerName) {
            this.playerName = playerName;
        }

        public Integer getFinalTerritory() {
            return finalTerritory;
        }

        public void setFinalTerritory(Integer finalTerritory) {
            this.finalTerritory = finalTerritory;
        }

        public Integer getFinalArmy() {
            return finalArmy;
        }

        public void setFinalArmy(Integer finalArmy) {
            this.finalArmy = finalArmy;
        }
    }
}