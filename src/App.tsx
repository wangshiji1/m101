import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
import Layout from "@/components/Layout"
import Dashboard from "@/pages/Dashboard"
import Topology from "@/pages/Topology"
import Control from "@/pages/Control"
import Strategy from "@/pages/Strategy"
import Fault from "@/pages/Fault"
import Report from "@/pages/Report"

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/topology" element={<Topology />} />
          <Route path="/control" element={<Control />} />
          <Route path="/strategy" element={<Strategy />} />
          <Route path="/fault" element={<Fault />} />
          <Route path="/report" element={<Report />} />
        </Route>
      </Routes>
    </Router>
  )
}
