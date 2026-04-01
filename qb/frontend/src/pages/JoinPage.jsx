import { useState, useEffect } from 'react'
import { joinGame } from '../hooks/games'
import { useNavigate } from "react-router-dom"
import { useGameSocketContext } from '../context/GameSocketContext'
import './JoinPage.css';
import Navbar from '../components/Navbar/Navbar';
export default function JoinPage() {
  const [pin, setPin] = useState('')
  const [name, setName] = useState(localStorage.getItem('display_name') || '')
  const navigate = useNavigate()
  const { setWsUrl } = useGameSocketContext()

  useEffect(() => {
    sessionStorage.removeItem('wsUrl') 
    setWsUrl(null)  
  }, [])

  async function handleSubmit() {
    const data = await joinGame(pin, name)
    if (data.guest_token) {
      sessionStorage.setItem('guest_token', data.guest_token)
    }
    sessionStorage.setItem('wsUrl', data.ws_url)  
    sessionStorage.setItem('participantId', data.participant_id) 
    setWsUrl(data.ws_url)  
    navigate('/lobby', { state: { displayName: name, pin, wsUrl: data.ws_url } })
  }

  return (
    <div className="join-page">
      <Navbar />
      <div className="join-content">
        <div className="join-container">
          <div className="join-header">
            <h1 className="join-title">Join Game</h1>
            <p className="join-subtitle">Enter your PIN and display name to join.</p>
          </div>
          <div className="join-divider" />
          <div className="join-fields">
            <div className="join-field">
              <label className="join-field-label">Game PIN</label>
              <input className="join-input" placeholder="e.g. 482910" value={pin} onChange={e => setPin(e.target.value)} />
            </div>
            <div className="join-field">
              <label className="join-field-label">Display Name</label>
              <input className="join-input" placeholder="Your name" value={name} onChange={e => setName(e.target.value)} />
            </div>
          </div>
          <button className="join-btn" onClick={handleSubmit} disabled={!pin.trim() || !name.trim()}>
            Join Game
          </button>
        </div>
      </div>
    </div>
  );
 }