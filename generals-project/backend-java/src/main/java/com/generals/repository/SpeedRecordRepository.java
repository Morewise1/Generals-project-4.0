package com.generals.repository;

import com.generals.model.SpeedRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SpeedRecordRepository extends JpaRepository<SpeedRecord, Long> {

    Optional<SpeedRecord> findByPlayerName(String playerName);

    @Query("SELECT s FROM SpeedRecord s ORDER BY s.winTimeSeconds ASC")
    List<SpeedRecord> findAllOrderByWinTimeAsc();

    @Query("SELECT s FROM SpeedRecord s ORDER BY s.winTimeSeconds ASC LIMIT 10")
    List<SpeedRecord> findTop10OrderByWinTimeAsc();

    boolean existsByPlayerName(String playerName);
}