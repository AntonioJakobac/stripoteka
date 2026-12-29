import { ApiBase, type Schemas } from './api-base';

export type Home = Schemas['HomeDto'];

class HomeApi extends ApiBase {
  getAll() {
    return this.get<Home>('/home');
  }
}

export const homeApi = new HomeApi();
