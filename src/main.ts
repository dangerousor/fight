import './styles/main.css';
import { FightGameApp } from './ui/app';

const root = document.getElementById('app');
if (root) {
  new FightGameApp(root);
}
