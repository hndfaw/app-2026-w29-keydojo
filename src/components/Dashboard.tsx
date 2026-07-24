/**
 * Progress dashboard shown between sessions: one row per pack with how many
 * shortcuts are learned, how many reviews are due today, and lifetime recall
 * accuracy. Pure presentation — all the arithmetic lives in `core/progress`.
 */

import { progressReport } from '../core/progress'
import type { Pack } from '../core/pack'
import type { Card } from '../core/scheduler'
import type { ReviewStats } from '../core/storage'

export interface DashboardProps {
  packs: readonly Pack[]
  cards: readonly Card[]
  stats: Record<string, ReviewStats>
  now: number
}

export function Dashboard({ packs, cards, stats, now }: DashboardProps) {
  const rows = progressReport(packs, cards, stats, now)
  return (
    <section className="dashboard" aria-label="Progress">
      <h2>Progress</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Pack</th>
            <th scope="col">Learned</th>
            <th scope="col">Due today</th>
            <th scope="col">Accuracy</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.packId}>
              <th scope="row">{row.name}</th>
              <td>
                {row.learned} / {row.total}
              </td>
              <td>{row.dueToday}</td>
              <td>{row.accuracy === null ? '—' : `${Math.round(row.accuracy * 100)}%`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
