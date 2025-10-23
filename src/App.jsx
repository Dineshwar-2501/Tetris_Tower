import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './App.css'
import Tetris from './pages/Tetris'
import Tower from './pages/Tower'
import GamePage from './pages/GamePage'
import Error from './pages/Error'
import Particle from './pages/Particle'

function App() {

  return (
    <BrowserRouter basename='/Tetris_Tower/'>
    <Routes>
      <Route path='/tetris' element={<Tetris/>}/>
      <Route path='/tricky' element={<Tower/>} />
      <Route path='/'  element={<GamePage/>} />
      <Route path='*' element={<Error/>} />
      <Route path='/Particle' element={<Particle/>} />

    </Routes>
    </BrowserRouter>
  )
}

export default App
