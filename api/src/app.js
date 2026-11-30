import express from 'express'
import { handleError, notFound } from './middleware/errors.js'
import { produtosRouter, fornecedoresRouter } from './routes/catalogo.js'
import { entradasRouter } from './routes/entradas.js'

export const app = express()

app.disable('x-powered-by')
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (req, res) => {
  res.status(200).json({ data: { status: 'ok' } })
})

app.use('/api/produtos', produtosRouter)
app.use('/api/fornecedores', fornecedoresRouter)
app.use('/api/entradas', entradasRouter)

app.use(notFound)
app.use(handleError)
