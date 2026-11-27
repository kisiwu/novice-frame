import { createWithSchema } from './typed-routing-2/routing';

const router = createWithSchema();

router.get(
  {
    path: '/example',
    schema: {},
  },
  (req, res) => {
    res.send('Hello World');
  }
);
