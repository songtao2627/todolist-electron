import React from 'react'
import { useTasks } from '../../context/AppContext'
import './Stats.css'

function StatsCard() {
  const { stats } = useTasks()

  return (
    <section>
      <div className="glass stats-card">
        <div className="stats-grid">
          <div className="stat-item">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">总任务</div>
          </div>
          <div className="stat-item">
            <div className="stat-value completed">{stats.completed}</div>
            <div className="stat-label">已完成</div>
          </div>
          <div className="stat-item">
            <div className="stat-value active">{stats.active}</div>
            <div className="stat-label">进行中</div>
          </div>
          <div className="stat-item">
            <div className="stat-value high">{stats.highPriority}</div>
            <div className="stat-label">高优先级</div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default StatsCard
