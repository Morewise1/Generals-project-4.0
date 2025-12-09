package com.generals.repository;

import com.generals.model.GameRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface GameRecordRepository extends JpaRepository<GameRecord, Long> {

    List<GameRecord> findByPlayerNameOrderByGameDateDesc(String playerName);

    List<GameRecord> findByPlayerNameAndGameResultOrderByGameDateDesc(String playerName, String gameResult);

    @Query("SELECT COUNT(g) FROM GameRecord g WHERE g.playerName = :playerName AND g.gameResult = 'WIN'")
    Long countWinsByPlayerName(@Param("playerName") String playerName);

    @Query("SELECT g FROM GameRecord g WHERE g.gameDate >= :startDate ORDER BY g.gameDate DESC")
    List<GameRecord> findRecentRecords(@Param("startDate") LocalDateTime startDate);

    @Query("SELECT g FROM GameRecord g WHERE g.playerName = :playerName AND g.gameResult = 'WIN' ORDER BY g.winTimeSeconds ASC")
    List<GameRecord> findBestTimeRecords(@Param("playerName") String playerName);
}