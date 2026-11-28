import React from 'react';
import { Link } from 'react-router-dom';

const NotFound: React.FC = () => {
  return (
    <div className="bg-paper min-h-screen">
      <article className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="font-display text-4xl md:text-5xl text-ink font-bold mb-4">Página não encontrada</h1>
        <div className="h-px w-16 bg-wine mb-12"></div>

        <div className="prose prose-lg max-w-none font-serif text-ink/90 leading-relaxed space-y-6">
          <p>
            O endereço procurado não corresponde a nenhum documento ou coleção do acervo. Ele pode ter sido digitado de forma incorreta ou o texto pode ter mudado de lugar.
          </p>
          <p>
            <Link to="/" className="text-wine font-sans text-sm font-bold uppercase tracking-wide hover:underline">
              Voltar ao acervo
            </Link>
          </p>
        </div>
      </article>
    </div>
  );
};

export default NotFound;
