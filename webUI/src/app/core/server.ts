import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

/** Plain requests to the server. The interceptor adds the token and turns problems into RuleError. */
@Injectable({ providedIn: 'root' })
export class Server {
  private http = inject(HttpClient);

  get<T>(address: string) {
    return firstValueFrom(this.http.get<T>(environment.apiAddress + address));
  }
  post<T>(address: string, body: unknown) {
    return firstValueFrom(this.http.post<T>(environment.apiAddress + address, body));
  }
  put<T>(address: string, body: unknown) {
    return firstValueFrom(this.http.put<T>(environment.apiAddress + address, body));
  }
  patch<T>(address: string, body: unknown) {
    return firstValueFrom(this.http.patch<T>(environment.apiAddress + address, body));
  }
  delete(address: string) {
    return firstValueFrom(this.http.delete(environment.apiAddress + address));
  }

  /** A newly chosen picture is a data URL. Stores it and gives its address; others stay as they are. */
  async storeImage(image: string): Promise<string> {
    if (!image.startsWith('data:')) return image;
    const file = await (await fetch(image)).blob();
    const form = new FormData();
    form.append('file', file, 'picture.jpg');
    const stored = await this.post<{ url: string }>('admin/uploads', form);
    return stored.url;
  }
}
