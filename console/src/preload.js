'use strict'

const { contextBridge, ipcRenderer } = require('electron')
const { strings } = require('./i18n')

contextBridge.exposeInMainWorld('phoenix', {
  i18n: () => ({ ...strings }),
  state: () => ipcRenderer.invoke('phoenix:state'),
  launch: id => ipcRenderer.invoke('phoenix:launch', id),
  stop: id => ipcRenderer.invoke('phoenix:stop', id),
  browse: (id, filter) => ipcRenderer.invoke('phoenix:browse', id, filter),
  open: target => ipcRenderer.invoke('phoenix:open', target),
  openUrl: url => ipcRenderer.invoke('phoenix:openUrl', url),
})
