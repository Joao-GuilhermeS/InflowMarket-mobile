import './App.css'
import './index.css'

// Catch initialization/import errors before they can leave the app blank.
void import('./bootstrap').catch(error => {
  console.error('Não foi possível iniciar o InflowMarket.', error)
  const root = document.getElementById('root')!
  const main = document.createElement('main')
  main.className = 'startup-error'
  main.setAttribute('role', 'alert')
  const title = document.createElement('h1')
  title.textContent = 'Não foi possível iniciar o InflowMarket'
  const message = document.createElement('p')
  message.textContent = 'Atualize a página. Se o problema continuar, entre em contato com o responsável pelo sistema.'
  const retry = document.createElement('button')
  retry.type = 'button'
  retry.textContent = 'Tentar novamente'
  retry.addEventListener('click', () => window.location.reload())
  main.append(title, message, retry)
  root.replaceChildren(main)
})
