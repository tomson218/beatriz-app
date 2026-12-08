import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import useGetPostsByEventIdQuery from '@/features/posts/api/queries/useGetPostsByEventIdQuery';
import useAddPostToForumMutation from '@/features/posts/api/mutations/useAddPostToForumMutation';
import useGetEventByIdQuery from '@/features/events/api/queries/useGetEventByIdQuery';
import PostCard from '@/features/posts/components/PostCard/PostCard';
import { isEmptyMessage, isPostAuthor } from '@/features/posts/utils/forum';
import { Button } from '@/shared/components/ui/Button/Button';
import classes from './Forum.module.css';

/** Event forum: list of posts and a form to add a new one. */
const Forum = () => {
	const { eventId = '' } = useParams();

	const { data: posts = [], isLoading: isPostsLoading, refetch } = useGetPostsByEventIdQuery(eventId);
	const { data: eventDetails, isLoading: isEventDetailsLoading } = useGetEventByIdQuery(eventId);
	const { mutate: addPost } = useAddPostToForumMutation(refetch);

	const [isFormOpen, setIsFormOpen] = useState(false);
	const [isMessageEmpty, setIsMessageEmpty] = useState(false);
	const messageRef = useRef<HTMLTextAreaElement>(null);

	const handleOpenForm = () => {
		setIsFormOpen(true);
		setIsMessageEmpty(false);
	};

	const handleAddPost = () => {
		const message = messageRef.current?.value ?? '';

		if (isEmptyMessage(message)) {
			setIsMessageEmpty(true);
			return;
		}

		setIsFormOpen(false);
		addPost({ message, eventId });
	};

	if (isPostsLoading || isEventDetailsLoading) {
		return <p>Ładowanie...</p>;
	}

	return (
		<main>
			<h2 className={classes['forum-title']}>Opinie dla {eventDetails?.name}</h2>

			{posts.length === 0 ? (
				<p>Brak postów dla tego wydarzenia!</p>
			) : (
				<section className={classes['forum-posts']}>
					{posts.map(post => (
						<PostCard key={post._id} post={post} isAuthorPost={isPostAuthor(post.user._id)} />
					))}
				</section>
			)}

			<aside className={classes.toggle}>
				{isFormOpen ? (
					<section className={classes.wrapper}>
						<textarea
							ref={messageRef}
							rows={4}
							cols={30}
							placeholder='Wpisz swoją wiadomość...'
							className={classes['textarea-box']}
						/>

						<section className={classes.buttons}>
							<Button onClick={handleAddPost}>Dodaj</Button>
							<Button variant='secondary' onClick={() => setIsFormOpen(false)}>
								Anuluj
							</Button>
						</section>
						{isMessageEmpty && <p className={classes['error-info']}>Twoja wiadomość jest pusta!!!</p>}
					</section>
				) : (
					<Button onClick={handleOpenForm}>Dodaj nowy post</Button>
				)}
			</aside>
		</main>
	);
};

export default Forum;
