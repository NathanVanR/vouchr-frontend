// Other organisations in the same city, their projects and a shared calendar, so efforts (two bake sales on one weekend, say)
// are not duplicated. The area comes from each organisation's address. Never anything about the people they help.
import { useState } from 'react'
import { useAuth } from '../../app/context.js'
import PageHero from '../../components/PageHero.jsx'
import { SearchBox } from '../../components/form.jsx'
import { Action, Badge, Card, Empty, Load, Results, Row, Sheet } from '../../components/ui.jsx'
import { FRESH, api, query, useApi, useSave } from '../../lib/api.js'
import { projectDates } from '../../lib/format.js'
import { AREA_RELATIONSHIP_LABELS, PROJECT_MODE_LABELS, plural, projectTypeName } from '../../lib/labels.js'
import { useDebounced } from '../../lib/useDebounced.js'
import AreaCalendar from './AreaCalendar.jsx'
import EventSheet from './EventSheet.jsx'

const placeName = (place) => [place.suburb, place.city].filter(Boolean).join(', ')

/** Choose where to look: our own city, any city or suburb that has organisations, or everywhere. */
function PlaceSearch({ orgId, place, ownCity, onChange }) {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const q = useDebounced(text.trim())
  const places = useApi(open && `/organizations/${orgId}/area/places${query({ q: q.length > 1 && q })}`)
  const choose = (next) => { onChange(next); setText(''); setOpen(false) }
  return (
    <section className="card">
      <h2>Where</h2>
      <p className="muted">
        Showing <strong>{!place ? `${ownCity || ''} (our area)`.trim() : place.all ? 'All areas' : placeName(place)}</strong>. Search any city or
        suburb to see what organisations there are working on.
      </p>
      <div className="actions mt">
        {place && <button type="button" className="btn btn-ghost btn-sm" onClick={() => choose(null)}>Back to our area</button>}
        {!place?.all && <button type="button" className="btn btn-ghost btn-sm" onClick={() => choose({ all: true })}>All areas</button>}
      </div>
      <div className="mt">
        <SearchBox
          label="Search a city or suburb" value={text} onChange={setText} onFocus={() => setOpen(true)} placeholder="e.g. Durban, Randburg…"
          hint="Only places with registered organisations are listed."
        />
      </div>
      {open && (
        <Load from={places} height={40} error="Could not search places.">
          {(list) => (
            <Results
              items={list} action="Show" empty="No places found. Try another spelling." onPick={({ city, suburb }) => choose(suburb ? { city, suburb } : { city })}
              label={(p) => <>{placeName(p)}<span className="muted small"> · {plural(p.organizationCount, 'organisation')}{p.suburb ? '' : ' in the city'}</span></>}
            >
              <li><Action quiet onClick={() => setOpen(false)}>Close</Action></li>
            </Results>
          )}
        </Load>
      )}
    </section>
  )
}

/** What one organisation is running, with a button per project to ask to join. */
function OrgSheet({ org, orgId, isAdmin, onClose }) {
  const projects = useApi(`/organizations/${orgId}/area/projects${query({ of: org.organizationId })}`, FRESH)
  const join = useSave(
    (projectId) => api.post(`/projects/${projectId}/participants`, { organizationId: orgId, status: 'REQUESTED' }),
    `Request sent. ${org.name}'s admin can accept it.`,
  )
  return (
    <Sheet title={org.name} onClose={onClose}>
      <p className="muted">{placeName(org)}{org.partner ? ' · One of our partners' : ''}</p>
      <Load from={projects} height={120} error="Could not load their projects.">
        {(list) => (
          <ul className="mt">
            {list.map((p) => {
              const [tone, label] = AREA_RELATIONSHIP_LABELS[p.relationship] || []
              return (
                <Row
                  key={p.projectId} top title={<strong>{p.name}</strong>}
                  meta={[projectTypeName(p.projectType, p.typeLabel), PROJECT_MODE_LABELS[p.mode], projectDates(p)].filter(Boolean).join(' · ')}
                  actions={!label && (isAdmin
                    ? <Action disabled={join.isPending} onClick={() => join.mutate(p.projectId)}>Request to join</Action>
                    : <span className="muted small">An admin can ask to join</span>)}
                >
                  {p.description && <div className="muted small">{p.description}</div>}
                  {label && <div className="badges" style={{ marginTop: 6 }}><Badge tone={tone}>{label}</Badge></div>}
                </Row>
              )
            })}
            {list.length === 0 && <li className="muted">No projects are being shown by this organisation.</li>}
          </ul>
        )}
      </Load>
    </Sheet>
  )
}

export default function Area() {
  const { activeOrgId, activeOrg, isAdmin } = useAuth()
  const [place, setPlace] = useState(null) // null = our own city, { city, suburb }, or { all: true }
  const [text, setText] = useState('')
  const [org, setOrg] = useState(null)
  const [eventSheet, setEventSheet] = useState(null) // { event?, day? }
  const orgs = useApi(`/organizations/${activeOrgId}/area/organizations${query(place || {})}`)
  const ownCity = activeOrg.city
  const where = !place ? ownCity || 'our area' : place.all ? 'All areas' : placeName(place)
  const q = text.trim().toLowerCase()
  const found = (orgs.data ?? []).filter((o) => `${o.name}\n${o.suburb || ''}`.toLowerCase().includes(q))
  return (
    <>
      <PageHero
        eyebrow={activeOrg.name}
        title="Area"
        subtitle={place || ownCity ? `What organisations in ${where} are working on` : 'Add a city to your organisation’s address to see your area, or search for a place'}
        stats={{ Organisations: orgs.data?.length, 'Projects shown': orgs.data?.reduce((n, o) => n + o.projectCount, 0) }}
        action={{ label: 'Add an event', onClick: () => setEventSheet({}) }}
      />
      <div className="page-body">
        <PlaceSearch orgId={activeOrgId} place={place} ownCity={ownCity} onChange={(next) => { setPlace(next); setText('') }} />
        <AreaCalendar orgId={activeOrgId} place={place} onAdd={(day) => setEventSheet({ day })} onOpen={(event) => setEventSheet({ event })} />
        <Card
          title={`Organisations in ${where}`}
          intro="Tap an organisation to see what it is running and ask to join a project. They can hide projects they do not want shown."
        >
          <div className="mt"><SearchBox label="Search these organisations" value={text} onChange={setText} placeholder="Name or suburb…" /></div>
          <Load from={orgs} count={2} height={70} error="Could not load the area.">
            {(all) => (
              <>
                {all.length === 0 && (
                  <Empty title="No other organisations here yet">
                    Other organisations appear once they have registered with an address in this place. Try searching for another city or suburb above.
                  </Empty>
                )}
                {all.length > 0 && found.length === 0 && <Empty title="No match">Try a different name or suburb.</Empty>}
                <ul className="mt">
                  {found.map((o) => (
                    <li key={o.organizationId}>
                      <button type="button" className="row-button" onClick={() => setOrg(o)}>
                        <div className="grow"><strong>{o.name}</strong><div className="meta">{placeName(o)}</div></div>
                        {o.partner && <Badge tone="ok">Partner</Badge>}
                        <Badge>{plural(o.projectCount, 'project')}</Badge>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Load>
        </Card>
      </div>
      {org && <OrgSheet org={org} orgId={activeOrgId} isAdmin={isAdmin} onClose={() => setOrg(null)} />}
      {eventSheet && <EventSheet orgId={activeOrgId} {...eventSheet} onClose={() => setEventSheet(null)} />}
    </>
  )
}
