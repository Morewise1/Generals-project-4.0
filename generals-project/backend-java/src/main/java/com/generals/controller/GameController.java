package com.generals.controller;

import org.springframework.web.bind.annotation.*;
import com.generals.service.LeaderboardService;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class GameController {

    @Autowired
    private LeaderboardService leaderboardService;

    @GetMapping("/health")
    public Map<String, Object> healthCheck() {
        Map<String, Object> response = new HashMap<>();
        response.put("status", "OK");
        response.put("message", "Server is running");
        response.put("timestamp", System.currentTimeMillis());
        return response;
    }

    // 新增：游戏开始时调用
    @PostMapping("/game/start")
    public Map<String, Object> gameStart(@RequestBody Map<String, String> request) {
        String playerName = request.get("playerName");
        leaderboardService.recordGameStart(playerName);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "游戏开始时间已记录");
        return response;
    }

    // 新增：游戏结束时调用
    @PostMapping("/game/end")
    public Map<String, Object> gameEnd(@RequestBody GameEndRequest request) {
        Map<String, Object> response = new HashMap<>();

        if ("WIN".equals(request.getResult())) {
            Map<String, Object> winResult = leaderboardService.recordGameWin(
                    request.getPlayerName(),
                    request.getFinalTerritory(),
                    request.getFinalArmy()
            );
            response.put("success", true);
            response.put("data", winResult);
            response.put("message", "游戏胜利记录已保存");
        } else {
            leaderboardService.recordGameLose(
                    request.getPlayerName(),
                    request.getFinalTerritory(),
                    request.getFinalArmy()
            );
            response.put("success", true);
            response.put("message", "游戏失败记录已保存");
        }

        return response;
    }

    // 请求体类
    public static class GameEndRequest {
        private String playerName;
        private String result; // WIN or LOSE
        private Integer finalTerritory;
        private Integer finalArmy;

        // Getter和Setter
        public String getPlayerName() {
            return playerName;
        }

        public void setPlayerName(String playerName) {
            this.playerName = playerName;
        }

        public String getResult() {
            return result;
        }

        public void setResult(String result) {
            this.result = result;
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