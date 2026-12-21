import { mount } from 'svelte';
import 'bootstrap/dist/css/bootstrap.css';
import 'animate.css/animate.css';
import './tribetron.sass';
import App from './App.svelte';

const target = document.getElementById('app');
if (!target) {
  throw new Error('Missing #app element');
}

export default mount(App, { target, intro: true });
