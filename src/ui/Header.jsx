import { useEffect, useRef } from 'react'
import { ChevronDown } from 'lucide-react'

import { classicSite, profile } from '../data/profile.js'
import { stops } from '../data/stops.js'
import { goTo } from '../lab/scroll.js'

export default function Header({ active }) {
    const menu = useRef()

    useEffect(() => {
        const close = (e) => {
            if (e.type === 'keydown' ? e.key === 'Escape' : !menu.current.contains(e.target)) menu.current.open = false
        }
        document.addEventListener('pointerdown', close)
        document.addEventListener('keydown', close)
        return () => {
            document.removeEventListener('pointerdown', close)
            document.removeEventListener('keydown', close)
        }
    }, [])

    return (
        <header className="header">
            <a
                className="brand"
                href="#entrance"
                onClick={(e) => {
                    e.preventDefault()
                    goTo('entrance')
                }}
            >
                {profile.shortName}
            </a>
            <nav aria-label="Lab">
                <a className="quiet" href={classicSite}>
                    2D version
                </a>
                <details ref={menu} className="menu">
                    <summary>
                        <span className="current">{stops[active].label}</span>
                        <span className="short">Menu</span>
                        <ChevronDown size={16} aria-hidden="true" />
                    </summary>
                    <ul>
                        {stops.map((stop, i) => (
                            <li key={stop.id}>
                                <a
                                    href={`#${stop.id}`}
                                    aria-current={i === active ? 'location' : undefined}
                                    onClick={(e) => {
                                        e.preventDefault()
                                        menu.current.open = false
                                        goTo(stop.id)
                                    }}
                                >
                                    {stop.label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </details>
            </nav>
        </header>
    )
}
