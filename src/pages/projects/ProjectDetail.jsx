import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../../app/context.js'
import PageHero from '../../components/PageHero.jsx'
import { Action, Badge, Load } from '../../components/ui.jsx'
import { useApi } from '../../lib/api.js'
import { projectDates } from '../../lib/format.js'
import { PROJECT_MODE_LABELS, projectTypeName, serviceName } from '../../lib/labels.js'
import { EventRow } from '../area/AreaCalendar.jsx'
import EventSheet from '../area/EventSheet.jsx'
import { EnrolCard, EnrolledPeople } from './Enrolment.jsx'
import { ActivityCard, HandoutCard, ReceiveCard, StockCard } from './Ledger.jsx'
import ParticipantsCard from './ParticipantsCard.jsx'
import { SettingsCard } from './ProjectForm.jsx'

const BACK = ['/app/projects', 'Projects']

/** Key days of a project. They are calendar events linked to it, so they also show on the Area calendar unless hidden. */
function DatesCard({ project }) {
  const events = useApi(`/projects/${project.projectId}/events`)
  const [sheet, setSheet] = useState(null) // { event? }
  const canSchedule = project.canEdit && !project.participant && project.status === 'ACTIVE' // only whoever runs the project
  const run = projectDates(project)
  if (!canSchedule && !run && events.data?.length === 0) return null
  return (
    <section className="card">
      <div className="row-between">
        <h2>Dates</h2>
        {canSchedule && <Action onClick={() => setSheet({})}>Add a date</Action>}
      </div>
      {run && <p className="muted">Runs: {run}</p>}
      <Load from={events} height={40} error="Could not load the dates.">
        {(list) => (
          <ul className="mt">
            {list.map((e) => <EventRow key={e.eventId} event={e} onEdit={canSchedule && ((event) => setSheet({ event }))} />)}
            {list.length === 0 && <li className="muted">No key dates yet.</li>}
          </ul>
        )}
      </Load>
      {sheet && <EventSheet orgId={project.organizationId} projectId={project.projectId} event={sheet.event} onClose={() => setSheet(null)} />}
    </section>
  )
}

function Project({ project: p }) {
  const { orgs, activeOrgId } = useAuth()
  const participants = useApi(`/projects/${p.projectId}/participants`).data ?? []
  const enrolments = useApi(`/projects/${p.projectId}/enrolments`)
  // whose people we enrol: the active organisation when it takes part, otherwise one of ours that does
  const involved = [p.organizationId, ...participants.filter((x) => x.status === 'ACTIVE').map((x) => x.organizationId)]
  const ours = [activeOrgId, ...Object.keys(orgs)].find((id) => involved.includes(id)) || p.organizationId
  const canAdd = p.canEdit && p.status === 'ACTIVE'
  const gives = p.mode !== 'COLLECT'
  const named = gives && !p.openHandout // people are only enrolled when the project records who got something
  const shared = { project: p, orgId: ours, enrolled: enrolments.data ?? [] }
  return (
    <>
      <PageHero
        back={BACK} eyebrow={`${projectTypeName(p.projectType, p.typeLabel)} · ${p.organizationName}`} title={p.name}
        subtitle={[projectDates(p), p.description].filter(Boolean).join(' · ')}
      />
      <div className="page-body">
        <div className="badges">
          {p.status === 'ARCHIVED' && <Badge>Archived</Badge>}
          {p.participant && <Badge tone="ok">Joined</Badge>}
          <Badge>{PROJECT_MODE_LABELS[p.mode]}</Badge>
          {p.openHandout && <Badge tone="info">Open handout: no names</Badge>}
          {p.requiredServiceType && <Badge tone="info">Requires {serviceName(p.requiredServiceType).toLowerCase()}</Badge>}
        </div>
        {p.participant && (
          <p className="message">This project is run by {p.organizationName}. You can enrol your own people in it; only they can change its settings.</p>
        )}
        {p.canAdmin && <SettingsCard project={p} />}
        {p.canEdit && <ParticipantsCard participants={participants} {...shared} />}
        <DatesCard project={p} />
        <StockCard project={p} />
        {canAdd && p.mode !== 'DISTRIBUTE' && <ReceiveCard {...shared} />}
        {canAdd && gives && <HandoutCard {...shared} />}
        <ActivityCard project={p} />
        {canAdd && named && <EnrolCard {...shared} />}
        {named && <EnrolledPeople project={p} enrolments={enrolments} showOrg={involved.length > 1} />}
      </div>
    </>
  )
}

export default function ProjectDetail() {
  const project = useApi(`/projects/${useParams().id}`)
  if (project.data) return <Project key={project.data.projectId} project={project.data} />
  return (
    <>
      <PageHero title="Project" back={BACK} />
      <div className="page-body"><Load from={project} count={3} error="Could not load this project." /></div>
    </>
  )
}
