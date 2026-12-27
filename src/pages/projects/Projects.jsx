import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../app/context.js'
import { Icon } from '../../components/Icon.jsx'
import PageHero from '../../components/PageHero.jsx'
import { Action, Badge, Empty, Load } from '../../components/ui.jsx'
import { api, useApi, useSave } from '../../lib/api.js'
import { projectDates } from '../../lib/format.js'
import { projectTypeName, serviceName } from '../../lib/labels.js'
import { NewProjectSheet } from './ProjectForm.jsx'

const FILTERS = {
  All: () => true,
  Active: (p) => p.status === 'ACTIVE' && !p.participant,
  Joined: (p) => p.participant,
  Archived: (p) => p.status === 'ARCHIVED',
}

const ProjectCard = ({ project: p }) => (
  <Link className="project-card" to={`/app/projects/${p.projectId}`}>
    <span className="kicker">{projectTypeName(p.projectType, p.typeLabel)}</span>
    <strong>{p.name}</strong>
    {p.participant && <span className="muted small">Run by {p.organizationName}</span>}
    {p.startsOn && <span className="muted small">{projectDates(p)}</span>}
    {p.description && <span className="muted">{p.description}</span>}
    <span className="badges">
      {p.status === 'ARCHIVED' && <Badge>Archived</Badge>}
      {p.participant && <Badge tone="ok">Joined</Badge>}
      {p.requiredServiceType && <Badge tone="info">Requires {serviceName(p.requiredServiceType).toLowerCase()}</Badge>}
    </span>
  </Link>
)

/** An invitation to work on somebody's project, or a request to join one of ours. */
function Question({ of: p, isAdmin }) {
  const invited = p.status === 'PENDING'
  const answer = useSave(
    (status) => api.patch(`/participants/${p.participantId}`, { status }),
    (_, status) => {
      if (invited) return status === 'ACTIVE' ? 'Invitation accepted.' : 'Invitation declined.'
      return status === 'ACTIVE' ? 'They can now take part.' : 'Request declined.'
    },
  )
  return (
    <div className="invite-card">
      <div className="dot"><Icon name="partners" /></div>
      <div className="grow">
        <strong>{invited ? p.ownerOrganizationName : p.organizationName}</strong> {invited ? 'invited us to' : 'asked to join'} <strong>{p.projectName}</strong>
        <div className="muted small">{projectTypeName(p.projectType, p.projectTypeLabel)}</div>
      </div>
      {isAdmin && p.canRespond ? (
        <div className="actions">
          <Action disabled={answer.isPending} onClick={() => answer.mutate('ACTIVE')}>Accept</Action>
          <Action danger disabled={answer.isPending} onClick={() => answer.mutate('DECLINED')}>Decline</Action>
        </div>
      ) : <span className="muted small">An admin can answer</span>}
    </div>
  )
}

export default function Projects() {
  const { activeOrgId, activeOrg, isAdmin } = useAuth()
  const projects = useApi(`/organizations/${activeOrgId}/projects`)
  const questions = useApi(`/organizations/${activeOrgId}/participants`)
  const people = useApi(`/organizations/${activeOrgId}/people`)
  const [filter, setFilter] = useState('All')
  const [creating, setCreating] = useState(false)
  return (
    <>
      <PageHero
        eyebrow={activeOrg.name}
        title="Projects"
        stats={{
          'Active projects': projects.data?.filter((p) => p.status === 'ACTIVE').length,
          People: people.data?.length,
          Invitations: questions.data?.filter((q) => q.status === 'PENDING').length,
        }}
        action={isAdmin ? { label: 'New project', onClick: () => setCreating(true) } : undefined}
      >
        <div className="chips" role="group" aria-label="Filter projects">
          {Object.keys(FILTERS).map((name) => (
            <button key={name} type="button" className={`chip${filter === name ? ' on' : ''}`} aria-pressed={filter === name} onClick={() => setFilter(name)}>{name}</button>
          ))}
        </div>
      </PageHero>
      <div className="page-body">
        {questions.data?.map((q) => <Question key={q.participantId} of={q} isAdmin={isAdmin} />)}
        <Load from={projects} count={3} height={110} error="Failed to load projects.">
          {(all) => {
            const list = all.filter(FILTERS[filter])
            if (list.length) return <div className="grid">{list.map((p) => <ProjectCard key={p.projectId} project={p} />)}</div>
            const first = isAdmin ? 'Tap the yellow button to add your first project, such as a feeding scheme or a clothing drive.' : 'An organisation admin can add a project.'
            return (
              <section className="card">
                <Empty title={filter === 'All' ? 'No projects yet' : 'Nothing here'}>{filter === 'All' ? first : 'No projects match this filter.'}</Empty>
              </section>
            )
          }}
        </Load>
      </div>
      {creating && <NewProjectSheet onClose={() => setCreating(false)} />}
    </>
  )
}
