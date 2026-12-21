import './styles.css'
import { append } from './dom'
import App from './App'

const root = document.getElementById('app')!
append(root, App({ url: '/dataset.json' }))
