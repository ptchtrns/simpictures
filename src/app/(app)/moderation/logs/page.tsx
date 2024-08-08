"use client"

import { getLogs } from "@/app/actions/moderation/logs"
import { useEffect, useState } from "react"
import { Log } from "@/models/Log"

export default function page () {
  const [logs, setLogs] = useState([])
  useEffect(() => {
    const fetch = async () => {
      const logs = await getLogs()
      setLogs(JSON.parse(logs))
    }
    fetch()
  }, [])
  return(
    <div className="block-element p-6">
      <h1 className="text-xl mb-4">Logs</h1>
      <div>
        { logs.map((log: Log) => (
          <>
          <div>
            <p><span className="text-color-secondary">{log.time.toString()}</span> {log.msg}</p>
          </div>
          </>
        )) }
      </div>
    </div>
  )
}