const axios = {
  create: jest.fn(() => axios),
  get: jest.fn(),
  post: jest.fn(),
  interceptors: {
    request: {
      use: jest.fn(),
      handlers: [{ fulfilled: (config) => config }],
    },
    response: {
      use: jest.fn(),
      eject: jest.fn(),
    }
  },
};

export default axios;