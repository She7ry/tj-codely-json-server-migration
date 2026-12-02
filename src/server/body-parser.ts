import bodyParser from 'body-parser'

const middlewares = [
  // `extended` is meaningless for the json parser (hence missing from its
  // types) but was passed by the original implementation, so it's kept
  bodyParser.json({ limit: '10mb', extended: false } as bodyParser.OptionsJson),
  bodyParser.urlencoded({ extended: false }),
]

export default middlewares
