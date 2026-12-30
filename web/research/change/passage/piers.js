'use strict'

const params = new URL(location.href).searchParams
const back = document.querySelector('.map-link')
const buttons = document.querySelectorAll('[data-pier]')
const chart = document.querySelector('.chart')

const destination = new URL(back.href)
if (params.get('order') === 'table') destination.searchParams.set('order', 'table')
if (params.get('edit') === '1') destination.searchParams.set('from', 'piers')
back.href = destination.href

function showPort(pier) {
  chart.dataset.show = pier
  document.getElementById('west').hidden = pier === 'm'
  document.getElementById('east').hidden = pier !== 'm'
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.pier === pier))
  }
}

for (const button of buttons) {
  button.addEventListener('click', () => showPort(button.dataset.pier))
}
showPort(params.get('pier') === 'm' ? 'm' : 'd')
