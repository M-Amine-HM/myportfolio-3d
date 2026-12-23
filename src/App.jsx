import { Component, lazy, Suspense, useCallback, useEffect, useState } from 'react'

import { goTo, readProgress, tour } from './lab/scroll.js'
import { stops } from './data/stops.js'
import Header from './ui/Header.jsx'
import { initialChoices } from './ui/Panels.jsx'
import ProjectDialog from './ui/ProjectDialog.jsx'
import Sections from './ui/Sections.jsx'

const Lab = lazy(() => import('./lab/Lab.jsx'))

// Without WebGL the page still works: only the 3D backdrop goes missing.
class LabBoundary extends Component {
    state = { failed: false }
    static getDerivedStateFromError() {
        return { failed: true }
    }
    render() {
        return this.state.failed ? null : this.props.children
    }
}

export default function App() {
    const [active, setActive] = useState(0)
    const [choices, setChoices] = useState(initialChoices)
    const [openProject, setOpenProject] = useState(null)

    useEffect(() => {
        const update = () => {
            tour.progress = readProgress()
            setActive(Math.round(tour.progress))
        }
        update()
        window.addEventListener('scroll', update, { passive: true })
        // Sections change height when the window or the fonts do.
        const observer = new ResizeObserver(update)
        observer.observe(document.querySelector('main'))
        return () => {
            window.removeEventListener('scroll', update)
            observer.disconnect()
        }
    }, [])

    const choose = useCallback((id, choice) => setChoices((all) => ({ ...all, [id]: choice })), [])

    const selectStation = useCallback((id, project) => {
        // The first click walks to the station, the second opens the project.
        if (stops[Math.round(tour.progress)].id === id) setOpenProject(project)
        else goTo(id)
    }, [])

    return (
        <>
            <div className="lab" aria-hidden="true">
                <LabBoundary>
                    <Suspense fallback={null}>
                        <Lab choices={choices} onSelect={selectStation} />
                    </Suspense>
                </LabBoundary>
            </div>
            <div className="scrim" aria-hidden="true" />
            <Header active={active} />
            <Sections choices={choices} onChoose={choose} onOpen={setOpenProject} />
            {openProject && <ProjectDialog project={openProject} onClose={() => setOpenProject(null)} />}
        </>
    )
}
