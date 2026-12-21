const people = ['Avery Chen', 'Samira Abbas', 'Jamie Bell', 'Robin Novak', 'Luis Torres', 'Mia Kim']
const cities = ['Toronto', 'Paris', 'Berlin', 'Warsaw', 'Madrid', 'Seoul']
const products = ['Workspace license', 'Analytics add-on', 'Team subscription']
const reports = [
  'Revenue',
  'Orders by region',
  'Refunds',
  'Product sales',
  'Retention',
  'Tax summary',
  'Inventory',
  'Payouts',
  'Forecasts',
]
for (const name of reports) {
  const item = document.createElement('li')
  const link = document.createElement('a')
  link.href = '#orders'
  link.textContent = name
  item.append(link)
  document.querySelector('#reports').append(item)
}
for (let i = 0; i < 24; i++) {
  const row = document.querySelector('tbody').insertRow()
  row.insertCell().textContent = '#' + (2096 - i)
  row.insertCell().textContent = people[i % 6]
  const status = document.createElement('span')
  status.textContent = i % 3 === 2 ? 'Pending' : 'Paid'
  row.insertCell().append(status)
  row.insertCell().textContent = '$' + (39 + i * 13) + '.00'
  row.insertCell().textContent = products[i % 3]
  row.insertCell().textContent = cities[i % 6]
}
const feed = document.querySelector('#feed ol')
function addEvent() {
  const item = document.createElement('li')
  const index = feed.childElementCount
  item.textContent = people[index % 6] + ' placed order #' + (2091 + index)
  feed.prepend(item)
}
for (let i = 0; i < 6; i++) addEvent()
document.querySelector('#add').addEventListener('click', addEvent)
const areas = document.querySelectorAll('.scroll-area')
document.querySelector('#hide').addEventListener('change', (event) => {
  for (const root of areas) {
    window.coreui.ScrollArea.getOrCreateInstance(root).dispose()
    window.coreui.ScrollArea.getOrCreateInstance(root, { autoHide: event.target.checked })
  }
})
document.querySelector('#rtl').addEventListener('change', (event) => {
  document.querySelector('.examples').dir = event.target.checked ? 'rtl' : 'ltr'
  for (const root of areas) window.coreui.ScrollArea.getOrCreateInstance(root).update()
})
