import { useRef, useCallback, useEffect } from 'react'

// Generate ringtone using Web Audio API (no external files needed)
export default function useRingtone() {
  const audioContextRef = useRef(null)
  const oscillatorRef = useRef(null)
  const gainNodeRef = useRef(null)
  const isPlayingRef = useRef(false)
  const intervalRef = useRef(null)

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRingtone()
    }
  }, [])

  const createRingtone = useCallback((type = 'incoming') => {
    // Stop any existing ringtone
    stopRingtone()

    try {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)()
      gainNodeRef.current = audioContextRef.current.createGain()
      gainNodeRef.current.connect(audioContextRef.current.destination)
      gainNodeRef.current.gain.value = 0.3

      const playTone = () => {
        if (!isPlayingRef.current || !audioContextRef.current) return

        const osc = audioContextRef.current.createOscillator()
        const gain = audioContextRef.current.createGain()
        
        osc.connect(gain)
        gain.connect(audioContextRef.current.destination)
        
        if (type === 'incoming') {
          // Classic phone ringtone pattern (two-tone)
          osc.frequency.value = 440 // A4 note
          gain.gain.setValueAtTime(0.3, audioContextRef.current.currentTime)
          gain.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + 0.4)
          osc.start()
          osc.stop(audioContextRef.current.currentTime + 0.4)

          // Second tone
          setTimeout(() => {
            if (!isPlayingRef.current || !audioContextRef.current) return
            const osc2 = audioContextRef.current.createOscillator()
            const gain2 = audioContextRef.current.createGain()
            osc2.connect(gain2)
            gain2.connect(audioContextRef.current.destination)
            osc2.frequency.value = 480 // Slightly higher
            gain2.gain.setValueAtTime(0.3, audioContextRef.current.currentTime)
            gain2.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + 0.4)
            osc2.start()
            osc2.stop(audioContextRef.current.currentTime + 0.4)
          }, 400)
        } else {
          // Outgoing call tone (ringback tone) - single tone
          osc.frequency.value = 440
          osc.type = 'sine'
          gain.gain.setValueAtTime(0.2, audioContextRef.current.currentTime)
          gain.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + 1)
          osc.start()
          osc.stop(audioContextRef.current.currentTime + 1)
        }
      }

      isPlayingRef.current = true
      playTone()
      
      // Repeat the ringtone
      const interval = type === 'incoming' ? 1500 : 3000
      intervalRef.current = setInterval(playTone, interval)

    } catch (error) {
      console.error('Error creating ringtone:', error)
    }
  }, [])

  const startIncomingRingtone = useCallback(() => {
    createRingtone('incoming')
  }, [createRingtone])

  const startOutgoingRingtone = useCallback(() => {
    createRingtone('outgoing')
  }, [createRingtone])

  const stopRingtone = useCallback(() => {
    isPlayingRef.current = false
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    
    if (oscillatorRef.current) {
      try {
        oscillatorRef.current.stop()
      } catch (e) {
        // Ignore if already stopped
      }
      oscillatorRef.current = null
    }
    
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close()
      } catch (e) {
        // Ignore if already closed
      }
      audioContextRef.current = null
    }
  }, [])

  return {
    startIncomingRingtone,
    startOutgoingRingtone,
    stopRingtone
  }
}
