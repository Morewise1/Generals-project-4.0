package com.generals.repository;

import com.generals.model.TotalWinsRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TotalWinsRecordRepository extends JpaRepository<TotalWinsRecord, Long> {

    Optional<TotalWinsRecord> findByPlayerName(String playerName);

    @Query("SELECT t FROM TotalWinsRecord t ORDER BY t.totalWins DESC")
    List<TotalWinsRecord> findAllOrderByTotalWinsDesc();

    @Query("SELECT t FROM TotalWinsRecord t ORDER BY t.totalWins DESC LIMIT 10")
    List<TotalWinsRecord> findTop10OrderByTotalWinsDesc();

    boolean existsByPlayerName(String playerName);
}