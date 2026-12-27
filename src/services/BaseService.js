class BaseService {
  constructor(httpClient) {
    this.httpClient = httpClient;
  }

  async post(path, payload, listKey) {
    return this.httpClient.post(path, payload, listKey);
  }
}

module.exports = BaseService;
