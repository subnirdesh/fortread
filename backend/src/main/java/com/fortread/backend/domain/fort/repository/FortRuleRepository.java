package com.fortread.backend.domain.fort.repository;

import com.fortread.backend.domain.fort.entity.FortRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FortRuleRepository extends JpaRepository<FortRule, Long> {

    List<FortRule> findByFortIdOrderByRuleNumberAsc(Long fortId);

    void deleteByFortId(Long fortId);
}