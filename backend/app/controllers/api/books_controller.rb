module Api
  class BooksController < ApplicationController
    # GET /api/books?status=tsundoku
    def index
      books = Book.order(created_at: :desc, id: :desc)
      books = books.where(status: params[:status]) if params[:status].present?
      render json: books
    end

    # POST /api/books
    def create
      book = Book.new(book_params)
      if book.save
        render json: book, status: :created
      else
        render_errors(book)
      end
    rescue ActiveRecord::RecordNotUnique
      # ほぼ同時に同じ ISBN が登録された場合
      book.errors.add(:isbn13, :taken)
      render_errors(book)
    end

    private
      def book_params
        params.expect(book: %i[title authors publisher published_on isbn13 page_count status purchase_price purchased_on])
      end

      def render_errors(book)
        body = { errors: book.errors.to_hash }
        # 登録済みの本が分かるようにする
        if book.errors.of_kind?(:isbn13, :taken)
          body[:existing_book] = Book.find_by(isbn13: book.isbn13)&.slice(:id, :title)
        end
        render json: body, status: :unprocessable_content
      end
  end
end
