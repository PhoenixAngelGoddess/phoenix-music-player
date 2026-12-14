'use strict'

const { contextBridge, ipcRenderer, webUtils } = require('electron')
const { strings } = require('./i18n')

contextBridge.exposeInMainWorld('phoenixVideoI18n', { ...strings })

contextBridge.exposeInMainWorld('phoenixVideo', {
  pathForFile: file => {
    try {
      return webUtils.getPathForFile(file) || (file && file.path) || ''
    } catch {
      return (file && file.path) || ''
    }
  },
  getState: () => ipcRenderer.invoke('video:getState'),
  pickFile: () => ipcRenderer.invoke('video:pickFile'),
  play: file => ipcRenderer.invoke('video:play', file),
  command: payload => ipcRenderer.invoke('video:command', payload),
  setConfig: patch => ipcRenderer.invoke('video:setConfig', patch),
  openConfigDir: () => ipcRenderer.invoke('video:openConfigDir'),
  openExternal: url => ipcRenderer.invoke('video:openExternal', url),
  onState: cb => ipcRenderer.on('video:state', (_e, data) => cb(data)),
  onNotice: cb => ipcRenderer.on('video:notice', (_e, data) => cb(data)),
})
