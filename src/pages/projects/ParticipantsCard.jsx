import { useNavigate } from 'react-router-dom'
import { useDialogs } from '../../app/context.js'
import { Select, Submit } from '../../components/form.jsx'
import { Action, Badge, Card, Row } from '../../components/ui.jsx'
import { api, useApi, useSave } from '../../lib/api.js'
import { PARTICIPANT_BADGES, activePartners } from '../../lib/labels.js'
import { useForm } from '../../lib/forms.js'

function Invite({ project, participants }) {
  const partnerships = useApi(`/organizations/${project.organizationId}/partnerships`)
  const open = participants.filter((p) => ['PENDING', 'REQUESTED', 'ACTIVE'].includes(p.status)).map((p) => p.organizationId)
  const options = activePartners(partnerships.data, project.organizationId).filter((o) => !open.includes(o.id))
  const form = useForm({ organizationId: '' })
  const organizationId = options.find((o) => o.id === form.values.organizationId)?.id || options[0]?.id
  const invite = useSave(
    () => api.post(`/projects/${project.projectId}/participants`, { organizationId, status: 'PENDING' }),
    'Invitation sent. Their admin can accept it on their dashboard.',
  )
  if (partnerships.isPending) return null
  if (!options.length) return <p className="muted small mt">To invite another organisation, first agree a partnership with it on the Partners tab.</p>
  return (
    <form className="mt" onSubmit={(e) => { e.preventDefault(); invite.mutate() }}>
      <Select form={form} name="organizationId" label="Invite a partner organisation" options={options.map((o) => [o.id, o.name])} value={organizationId} />
      <Submit saving={invite.isPending} label="Send invitation" busyLabel="Sending…" />
    </form>
  )
}

/** Other organisations working on this project, and (for the owner's admin) inviting more of them. */
export default function ParticipantsCard({ project, participants, orgId }) {
  const navigate = useNavigate()
  const { confirm } = useDialogs()
  const answer = useSave(
    ({ p, status }) => api.patch(`/participants/${p.participantId}`, { status }),
    (_, { status }) => ({ ACTIVE: 'They can now take part in this project.', DECLINED: 'Request declined.', ENDED: 'Done.' })[status],
  )
  const [endLabel, endTitle] = [
    { PENDING: 'Withdraw invitation', REQUESTED: 'Withdraw request' },
    { PENDING: 'Withdraw this invitation?', REQUESTED: 'Withdraw this request?' },
  ]
  async function end(p) {
    const message = 'Their people are no longer shown here to the other organisation.'
    if (!(await confirm({ title: endTitle[p.status] || 'End participation?', message, confirmLabel: 'Yes, end it', danger: true }))) return
    await answer.mutateAsync({ p, status: 'ENDED' })
    if (project.participant) navigate('/app/projects', { replace: true }) // we just left it
  }
  return (
    <Card
      title="Partners on this project"
      intro="Other organisations can work on this project too. You can invite a partner organisation, or accept a request from another organisation in your area. They enrol their own people. Each organisation sees the other's people only when those people agreed to be shared with partners."
    >
      <ul className="mt">
        <Row title={<strong>{project.organizationName}</strong>} meta="runs this project" />
        {participants.map((p) => {
          const [tone, label] = PARTICIPANT_BADGES[p.status]
          const asks = p.status === 'REQUESTED' && p.canRespond
          const leaving = p.organizationId === orgId && project.participant
          return (
            <Row
              key={p.participantId} title={<>{p.organizationName} <Badge tone={tone}>{label}</Badge></>}
              actions={asks ? (
                <>
                  <Action disabled={answer.isPending} onClick={() => answer.mutate({ p, status: 'ACTIVE' })}>Accept</Action>
                  <Action danger disabled={answer.isPending} onClick={() => answer.mutate({ p, status: 'DECLINED' })}>Decline</Action>
                </>
              ) : p.canEnd && <Action danger onClick={() => end(p)}>{endLabel[p.status] || (leaving ? 'Leave project' : 'Remove')}</Action>}
            />
          )
        })}
      </ul>
      {project.canAdmin && project.status === 'ACTIVE' && <Invite project={project} participants={participants} />}
    </Card>
  )
}
