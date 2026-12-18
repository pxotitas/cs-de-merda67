import '@fontsource-variable/outfit';
import '@fontsource-variable/pixelify-sans';
import './ui/style.css';
import { startApp } from './app';
import { showFailure } from './ui/failure';

if (document.createElement('canvas').getContext('webgl2')) {
  startApp().catch((error: unknown) => {
    console.error(error);
    showFailure('algo não carregou, recarrega a página');
  });
} else {
  showFailure('o jogo precisa de WebGL 2: ligue a aceleração de hardware nas configurações do navegador');
}
