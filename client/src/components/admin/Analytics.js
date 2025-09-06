// Analytics.js - 분석 컴포넌트
import React from 'react';
import { FiBarChart2, FiPieChart, FiTrendingUp } from 'react-icons/fi';
import './AdminComponents.css';

function Analytics({ stats }) {
  return (
    <div className="analytics">
      <div className="analytics-header">
        <h2>분석</h2>
        <p>시스템 사용 통계 및 분석</p>
      </div>

      <div className="analytics-grid">
        <div className="analytics-card">
          <div className="card-header">
            <FiBarChart2 />
            <h3>사용자 활동</h3>
          </div>
          <div className="chart-placeholder">
            <p>차트가 여기에 표시됩니다</p>
          </div>
        </div>

        <div className="analytics-card">
          <div className="card-header">
            <FiPieChart />
            <h3>메시지 분포</h3>
          </div>
          <div className="chart-placeholder">
            <p>파이 차트가 여기에 표시됩니다</p>
          </div>
        </div>

        <div className="analytics-card">
          <div className="card-header">
            <FiTrendingUp />
            <h3>성장 추이</h3>
          </div>
          <div className="chart-placeholder">
            <p>성장 차트가 여기에 표시됩니다</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Analytics;
