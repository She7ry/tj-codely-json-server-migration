export default function (req, res, next) {
  res.header('X-Konnichiwa', 'Sekai')
  next()
}
