class BaseService {
  constructor(httpClient) {
    this.httpClient = httpClient;
  }

  async post(path, payload) {
    return this.httpClient.post(path, payload);
  }
}

module.exports = BaseService;
