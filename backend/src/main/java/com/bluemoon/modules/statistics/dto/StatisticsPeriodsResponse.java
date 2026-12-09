package com.bluemoon.modules.statistics.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StatisticsPeriodsResponse {
    private List<String> thangNams;
    private List<Integer> nams;
    private String latestThangNam;
    private Integer latestNam;
}
